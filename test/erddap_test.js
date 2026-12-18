const { describe, it } = require('node:test');
const chai = require('chai');
const chaiHttp = require('chai-http');
const app = require('@/server');

chai.use(chaiHttp);
chai.should();
// const expect = chai.expect;

describe('Buoy', () => {
  describe('GET /erddap/buoy/query', () => {
    it('should get buoy data', (t, done) => {
      chai.request(app)
        .get('/erddap/buoy/query?ids=bid2&variables=WaterTempSurface&start=2010-07-01T12:00:00Z&end=2010-07-02T12:00:00Z')
        .end((err, res) => {
          if (err) return done(err);
          res.should.have.status(200);
          res.body.should.be.an('object');
          res.body.should.have.property('downsampled').that.is.a('boolean');
          res.body.data.should.be.an('array').that.is.not.empty;
          res.body.data.forEach((d) => {
            d.buoyId.should.equal('bid2');
            d.variable.should.equal('WaterTempSurface');
            chai.expect(d.value).to.satisfy((value) => value === null || typeof value === 'number');
            d.station_name.should.be.a('string');
            d.units.should.be.a('string');
            d.time.should.be.a('string');
          });
          done();
        });
    });
  });

  describe('GET /erddap/buoy/coordinates', () => {
    it('should get buoy coordinates', (t, done) => {
      chai.request(app)
        .get('/erddap/buoy/coordinates')
        .end((err, res) => {
          if (err) return done(err);
          res.should.have.status(200);
          res.body.should.be.an('array').that.is.not.empty;
          res.body.forEach((b) => {
            b.should.be.an('object');
            b.latitude.should.be.a('number');
            b.longitude.should.be.a('number');
            b.buoyId.should.be.a('string');
            b.station_name.should.be.a('string');
          });
          res.body.map((b) => b.buoyId).should.include.members(['bid2', 'bid3']);
          done();
        });
    });
  });
});
